"""Local harness. No network or transaction claims."""
import json
import sys
import unittest
from types import SimpleNamespace as NS, ModuleType

sdk = ModuleType("genlayer")
sdk.u32 = int
sdk.TreeMap = dict


class Return:
    def __init__(self, value):
        self.calldata = value


def consensus(propose, validate):
    value = propose()
    if not validate(Return(value)):
        raise ValueError("DISAGREE")
    return value


sdk.gl = gl = NS(Contract=object, public=NS(write=lambda f:f, view=lambda f:f),
                 message=NS(sender_address="owner"),
                 nondet=NS(web=NS()), vm=NS(UserError=ValueError, Return=Return,
                                             run_nondet_unsafe=consensus))
sys.modules["genlayer"] = sdk
import contract as c


class Market(unittest.TestCase):
    def setUp(self):
        gl.message.sender_address = "seller"
        self.book = c.Stemlot()
        self.book.list_lot(1, "May", 4, 4, 0, 300, 2)
        self.k = "seller/1"
        self.note = "Roses or tulips"
        gl.nondet.exec_prompt = lambda prompt: "110"

    def test_binding(self):
        with self.assertRaisesRegex(ValueError, "BUYERS_ONLY"):
            self.book.quote(self.k, 4, self.note)
        gl.message.sender_address = "a"
        self.book.quote(self.k, 4, self.note)
        self.book.quote(self.k, 3, self.note)
        for qty, mask in [(4, "110"), (3, "111")]:
            with self.assertRaisesRegex(ValueError, "QUOTE_CHANGED"):
                self.book.confirm(self.k, qty, mask, self.note)
        self.book.confirm(self.k, 3, "110", self.note)
        with self.assertRaisesRegex(ValueError, "DUPLICATE"):
            self.book.quote(self.k, 3, self.note)
        gl.message.sender_address = "b"
        gl.nondet.exec_prompt = lambda prompt: "100"
        self.book.quote(self.k, 4, "Only roses")
        self.book.confirm(self.k, 4, "100", "Only roses")
        lot = self.book._get(self.k)
        self.assertEqual(lot["left"], [0, 1, 0])
        self.book.collect(self.k)
        with self.assertRaisesRegex(ValueError, "NO_RESERVATION"):
            self.book.collect(self.k)
        gl.message.sender_address = "a"
        self.book.collect(self.k)
        self.assertEqual(self.book._get(self.k)["state"], "COMPLETE")

    def test_no_draft(self):
        gl.message.sender_address = "a"
        for values, error in [(["110","100"], "DISAGREE"), (["001"]*2, "UNAVAILABLE"),
                              (["bad"]*2, "UNCLEAR"), (["000"]*2, "UNCLEAR")]:
            gl.nondet.exec_prompt = lambda prompt: values.pop()
            with self.assertRaisesRegex(ValueError, error):
                self.book.quote(self.k, 2, self.note)
            self.assertFalse(self.book.quotation(self.k, "a"))

    def test_global_matching(self):
        from itertools import product
        for masks in product(["100","010","110","111"], repeat=3):
            for sizes in product([1,2], repeat=3):
                orders = [dict(mask=m, qty=q) for m,q in zip(masks,sizes)]
                stock = [2,2,1]
                plan = c.allocate(stock, orders)
                for i, choice in enumerate(plan):
                    if choice != 3:
                        self.assertEqual(masks[i][choice], "1")
                        stock[choice] -= sizes[i]
                self.assertGreaterEqual(min(stock), 0)
        def match(sizes):
            return c.allocate([2,0,0], [dict(mask="100",qty=q) for q in sizes])
        self.assertEqual(match([2,1,1]), [3,0,0])
        self.assertEqual(match([1,2]), [3,0])
        self.assertEqual(match([2,2]), [0,3])
